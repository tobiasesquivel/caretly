using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Clinica.Features.Clinic.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class RecordatorioDeTurnos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "reminder_hours",
                schema: "clinic",
                table: "settings",
                type: "integer",
                nullable: false,
                defaultValue: 24);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "reminder_hours",
                schema: "clinic",
                table: "settings");
        }
    }
}
