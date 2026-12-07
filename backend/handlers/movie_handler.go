package handlers

import (
	"net/http"
	"strconv"

	"bioskop-backend/config"
	"bioskop-backend/models"

	"github.com/gin-gonic/gin"
)

// GET /api/movies
func GetMovies(c *gin.Context) {
	query := `
		SELECT id, title, genre, duration_minutes, studio_name, show_time, ticket_price, COALESCE(poster_url, '')
		FROM movies
		ORDER BY id ASC
	`

	rows, err := config.DB.Query(c.Request.Context(), query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil daftar film"})
		return
	}
	defer rows.Close()

	movies := []models.Movie{}
	for rows.Next() {
		var m models.Movie
		err := rows.Scan(
			&m.ID, &m.Title, &m.Genre, &m.DurationMinutes,
			&m.StudioName, &m.ShowTime, &m.TicketPrice, &m.PosterURL,
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal membaca data film"})
			return
		}
		movies = append(movies, m)
	}

	c.JSON(http.StatusOK, movies)
}

// GET /api/movies/:id/seats
func GetBookedSeats(c *gin.Context) {
	movieID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID film tidak valid"})
		return
	}

	rows, err := config.DB.Query(
		c.Request.Context(),
		"SELECT seat_code FROM booking_seats WHERE movie_id = $1 ORDER BY seat_code ASC",
		movieID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil data kursi"})
		return
	}
	defer rows.Close()

	bookedSeats := []string{}
	for rows.Next() {
		var seat string
		if err := rows.Scan(&seat); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal membaca kode kursi"})
			return
		}
		bookedSeats = append(bookedSeats, seat)
	}

	c.JSON(http.StatusOK, gin.H{
		"movie_id":     movieID,
		"booked_seats": bookedSeats,
	})
}
