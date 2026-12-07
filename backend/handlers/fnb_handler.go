package handlers

import (
	"net/http"

	"bioskop-backend/config"
	"bioskop-backend/models"

	"github.com/gin-gonic/gin"
)

// GET /api/fnb
func GetFnbItems(c *gin.Context) {
	query := `
		SELECT id, name, category, price, COALESCE(image_url, '')
		FROM fnb_items
		ORDER BY id ASC
	`

	rows, err := config.DB.Query(c.Request.Context(), query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengambil menu F&B"})
		return
	}
	defer rows.Close()

	items := []models.FnbItem{}
	for rows.Next() {
		var item models.FnbItem
		err := rows.Scan(&item.ID, &item.Name, &item.Category, &item.Price, &item.ImageURL)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal membaca data F&B"})
			return
		}
		items = append(items, item)
	}

	c.JSON(http.StatusOK, items)
}
