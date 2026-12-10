using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Clinica.Features.Scheduling.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class QuitaDatosDelTp : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "rating",
                schema: "scheduling",
                table: "appointments");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "rating",
                schema: "scheduling",
                table: "appointments",
                type: "jsonb",
                nullable: true);
        }
    }
}
