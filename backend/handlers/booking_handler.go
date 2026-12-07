package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"net/http"
	"strings"

	"bioskop-backend/config"
	"bioskop-backend/models"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

func generateBookingCode() string {
	b := make([]byte, 3) // menghasilkan 6 karakter hex acak
	_, _ = rand.Read(b)
	return "TIX-" + strings.ToUpper(hex.EncodeToString(b))
}

// POST /api/bookings
func CreateBooking(c *gin.Context) {
	var req models.CreateBookingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format pesanan tidak valid: " + err.Error()})
		return
	}

	ctx := c.Request.Context()

	// 1. Mulai DB Transaction
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memulai transaksi"})
		return
	}
	defer tx.Rollback(ctx)

	// 2. Cek film & ambil harga tiket resmi dari DB
	var ticketPrice int
	err = tx.QueryRow(ctx, "SELECT ticket_price FROM movies WHERE id = $1", req.MovieID).Scan(&ticketPrice)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Film tidak ditemukan"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memverifikasi film"})
		return
	}

	totalPrice := ticketPrice * len(req.Seats)

	// 3. Hitung harga F&B dari DB (jika user memesan F&B)
	type fnbPrepared struct {
		ItemID   int
		Quantity int
		Subtotal int
	}
	preparedFnbs := []fnbPrepared{}

	for _, item := range req.Fnbs {
		var fnbPrice int
		err := tx.QueryRow(ctx, "SELECT price FROM fnb_items WHERE id = $1", item.FnbItemID).Scan(&fnbPrice)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				c.JSON(http.StatusNotFound, gin.H{"error": "Item F&B tidak ditemukan"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memverifikasi F&B"})
			return
		}

		subtotal := fnbPrice * item.Quantity
		totalPrice += subtotal
		preparedFnbs = append(preparedFnbs, fnbPrepared{
			ItemID:   item.FnbItemID,
			Quantity: item.Quantity,
			Subtotal: subtotal,
		})
	}

	// 4. Insert ke tabel bookings (header)
	bookingCode := generateBookingCode()
	var bookingID int
	err = tx.QueryRow(
		ctx,
		"INSERT INTO bookings (booking_code, movie_id, total_price) VALUES ($1, $2, $3) RETURNING id",
		bookingCode, req.MovieID, totalPrice,
	).Scan(&bookingID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menyimpan transaksi booking"})
		return
	}

	// 5. Insert kursi ke booking_seats
	for _, seat := range req.Seats {
		cleanSeat := strings.ToUpper(strings.TrimSpace(seat))
		_, err := tx.Exec(
			ctx,
			"INSERT INTO booking_seats (booking_id, movie_id, seat_code) VALUES ($1, $2, $3)",
			bookingID, req.MovieID, cleanSeat,
		)
		if err != nil {
			var pgErr *pgconn.PgError
			if errors.As(err, &pgErr) && pgErr.Code == "23505" {
				c.JSON(http.StatusConflict, gin.H{
					"error": "Kursi " + cleanSeat + " sudah dipesan. Silakan pilih kursi lain.",
				})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menyimpan kursi"})
			return
		}
	}

	// 6. Insert F&B ke booking_fnbs (jika ada)
	for _, fnb := range preparedFnbs {
		_, err := tx.Exec(
			ctx,
			"INSERT INTO booking_fnbs (booking_id, fnb_item_id, quantity, subtotal) VALUES ($1, $2, $3, $4)",
			bookingID, fnb.ItemID, fnb.Quantity, fnb.Subtotal,
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menyimpan pesanan F&B"})
			return
		}
	}

	// 7. Commit transaksi
	if err := tx.Commit(ctx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menyelesaikan transaksi"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message":      "Booking berhasil",
		"booking_code": bookingCode,
		"total_price":  totalPrice,
	})
}

// GET /api/bookings/:code
func GetTicketByCode(c *gin.Context) {
	code := strings.ToUpper(strings.TrimSpace(c.Param("code")))
	ctx := c.Request.Context()

	var bookingID int
	var ticket models.TicketResponse

	// 1. Ambil header booking + detail film
	headerQuery := `
		SELECT b.id, b.booking_code, m.title, m.studio_name, m.show_time, m.ticket_price, b.total_price, b.created_at
		FROM bookings b
		JOIN movies m ON b.movie_id = m.id
		WHERE b.booking_code = $1
	`
	err := config.DB.QueryRow(ctx, headerQuery, code).Scan(
		&bookingID, &ticket.BookingCode, &ticket.MovieTitle,
		&ticket.StudioName, &ticket.ShowTime, &ticket.TicketPrice,
		&ticket.TotalPrice, &ticket.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Tiket dengan kode tersebut tidak ditemukan"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil detail tiket"})
		return
	}

	// 2. Ambil daftar kursi pada tiket ini
	seatRows, err := config.DB.Query(
		ctx,
		"SELECT seat_code FROM booking_seats WHERE booking_id = $1 ORDER BY seat_code ASC",
		bookingID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil kursi tiket"})
		return
	}
	defer seatRows.Close()

	ticket.Seats = []string{}
	for seatRows.Next() {
		var seat string
		if err := seatRows.Scan(&seat); err == nil {
			ticket.Seats = append(ticket.Seats, seat)
		}
	}

	// 3. Ambil daftar F&B pada tiket ini (kosong jika tidak pesan)
	fnbQuery := `
		SELECT f.name, bf.quantity, f.price, bf.subtotal
		FROM booking_fnbs bf
		JOIN fnb_items f ON bf.fnb_item_id = f.id
		WHERE bf.booking_id = $1
	`
	fnbRows, err := config.DB.Query(ctx, fnbQuery, bookingID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil F&B tiket"})
		return
	}
	defer fnbRows.Close()

	ticket.Fnbs = []models.TicketFnbDetail{}
	for fnbRows.Next() {
		var f models.TicketFnbDetail
		if err := fnbRows.Scan(&f.Name, &f.Quantity, &f.Price, &f.Subtotal); err == nil {
			ticket.Fnbs = append(ticket.Fnbs, f)
		}
	}

	c.JSON(http.StatusOK, ticket)
}
