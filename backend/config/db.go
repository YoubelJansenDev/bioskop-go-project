package config

import (
	"context"
	"fmt"
	"log"
	"os"

	"github.com/jackc/pgx/v5/pgxpool"
)

var DB *pgxpool.Pool

func ConnectDB() {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("DATABASE_URL belum diatur di file .env")
	}

	pool, err := pgxpool.New(context.Background(), dsn)
	if err != nil {
		log.Fatalf("Gagal membuat connection pool: %v", err)
	}

	// Ping langsung saat startup untuk memastikan kredensial & DB valid
	if err := pool.Ping(context.Background()); err != nil {
		log.Fatalf("Gagal terhubung ke PostgreSQL: %v", err)
	}

	DB = pool
	fmt.Println("Berhasil terhubung ke database bioskop_go_db")
}