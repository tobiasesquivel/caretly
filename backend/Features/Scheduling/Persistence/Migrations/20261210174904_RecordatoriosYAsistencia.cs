using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Clinica.Features.Scheduling.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class RecordatoriosYAsistencia : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "arrived_at",
                schema: "scheduling",
                table: "appointments",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "confirmed_at",
                schema: "scheduling",
                table: "appointments",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "no_show_at",
                schema: "scheduling",
                table: "appointments",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "reminder_sent_at",
                schema: "scheduling",
                table: "appointments",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "arrived_at",
                schema: "scheduling",
                table: "appointments");

            migrationBuilder.DropColumn(
                name: "confirmed_at",
                schema: "scheduling",
                table: "appointments");

            migrationBuilder.DropColumn(
                name: "no_show_at",
                schema: "scheduling",
                table: "appointments");

            migrationBuilder.DropColumn(
                name: "reminder_sent_at",
                schema: "scheduling",
                table: "appointments");
        }
    }
}
