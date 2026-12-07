package models

import "time"

type Movie struct {
	ID              int    `json:"id"`
	Title           string `json:"title"`
	Genre           string `json:"genre"`
	DurationMinutes int    `json:"duration_minutes"`
	StudioName      string `json:"studio_name"`
	ShowTime        string `json:"show_time"`
	TicketPrice     int    `json:"ticket_price"`
	PosterURL       string `json:"poster_url"`
}

type FnbItem struct {
	ID       int    `json:"id"`
	Name     string `json:"name"`
	Category string `json:"category"`
	Price    int    `json:"price"`
	ImageURL string `json:"image_url"`
}

// Payload yang dikirim Next.js saat checkout
type BookingFnbInput struct {
	FnbItemID int `json:"fnb_item_id" binding:"required"`
	Quantity  int `json:"quantity" binding:"required,min=1"`
}

type CreateBookingRequest struct {
	MovieID int               `json:"movie_id" binding:"required"`
	Seats   []string          `json:"seats" binding:"required,min=1"`
	Fnbs    []BookingFnbInput `json:"fnbs"` // Opsional, boleh kosong atau tidak dikirim
}

// Response lengkap untuk halaman cetak tiket
type TicketFnbDetail struct {
	Name     string `json:"name"`
	Quantity int    `json:"quantity"`
	Price    int    `json:"price"`
	Subtotal int    `json:"subtotal"`
}

type TicketResponse struct {
	BookingCode string            `json:"booking_code"`
	MovieTitle  string            `json:"movie_title"`
	StudioName  string            `json:"studio_name"`
	ShowTime    string            `json:"show_time"`
	TicketPrice int               `json:"ticket_price"`
	Seats       []string          `json:"seats"`
	Fnbs        []TicketFnbDetail `json:"fnbs"`
	TotalPrice  int               `json:"total_price"`
	CreatedAt   time.Time         `json:"created_at"`
}