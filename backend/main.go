package main

import (
	"log"
	"os"

	"bioskop-backend/config"
	"bioskop-backend/handlers"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("File .env tidak ditemukan, menggunakan environment variable sistem")
	}

	config.ConnectDB()
	defer config.DB.Close()

	r := gin.Default()

	// Izinkan request dari frontend Next.js di port 3000
	r.Use(cors.New(cors.Config{
		AllowOrigins: []string{"http://localhost:3000"},
		AllowMethods: []string{"GET", "POST", "OPTIONS"},
		AllowHeaders: []string{"Origin", "Content-Type"},
	}))

	api := r.Group("/api")
	{
		api.GET("/movies", handlers.GetMovies)
		api.GET("/movies/:id/seats", handlers.GetBookedSeats)
		api.GET("/fnb", handlers.GetFnbItems)
		api.POST("/bookings", handlers.CreateBooking)
		api.GET("/bookings/:code", handlers.GetTicketByCode)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server bioskop berjalan di http://localhost:%s\n", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Gagal menjalankan server: %v", err)
	}
}
