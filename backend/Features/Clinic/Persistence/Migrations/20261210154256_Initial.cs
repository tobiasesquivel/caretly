using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Clinica.Features.Clinic.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class Initial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "clinic");

            migrationBuilder.CreateTable(
                name: "settings",
                schema: "clinic",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    tagline = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: true),
                    logo_file_id = table.Column<Guid>(type: "uuid", nullable: true),
                    brand_color = table.Column<string>(type: "character varying(7)", maxLength: 7, nullable: false),
                    address = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    phone = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                    email = table.Column<string>(type: "character varying(254)", maxLength: 254, nullable: true),
                    website = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    time_zone = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    default_language = table.Column<string>(type: "character varying(2)", maxLength: 2, nullable: false),
                    opening_hours = table.Column<string>(type: "jsonb", nullable: false),
                    min_appointment_minutes = table.Column<int>(type: "integer", nullable: false),
                    booking_window_days = table.Column<int>(type: "integer", nullable: false),
                    cancellation_notice_hours = table.Column<int>(type: "integer", nullable: false),
                    allow_patient_registration = table.Column<bool>(type: "boolean", nullable: false),
                    allow_specialist_registration = table.Column<bool>(type: "boolean", nullable: false),
                    require_email_verification = table.Column<bool>(type: "boolean", nullable: false),
                    require_specialist_approval = table.Column<bool>(type: "boolean", nullable: false),
                    captcha_enabled = table.Column<bool>(type: "boolean", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_settings", x => x.id);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "settings",
                schema: "clinic");
        }
    }
}
