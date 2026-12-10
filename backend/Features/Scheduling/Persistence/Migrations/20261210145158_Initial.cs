using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Clinica.Features.Scheduling.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class Initial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "scheduling");

            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:PostgresExtension:pg_trgm", ",,");

            migrationBuilder.CreateTable(
                name: "appointments",
                schema: "scheduling",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_id = table.Column<Guid>(type: "uuid", nullable: false),
                    specialist_id = table.Column<Guid>(type: "uuid", nullable: false),
                    specialty_id = table.Column<Guid>(type: "uuid", nullable: false),
                    starts_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    ends_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    patient_name = table.Column<string>(type: "character varying(130)", maxLength: 130, nullable: false),
                    specialist_name = table.Column<string>(type: "character varying(130)", maxLength: 130, nullable: false),
                    specialty_name = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    specialty_icon = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: false),
                    accepted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    completed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    cancellation = table.Column<string>(type: "jsonb", nullable: true),
                    rejection = table.Column<string>(type: "jsonb", nullable: true),
                    review = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: true),
                    record = table.Column<string>(type: "jsonb", nullable: true),
                    rating = table.Column<string>(type: "jsonb", nullable: true),
                    survey = table.Column<string>(type: "jsonb", nullable: true),
                    search_text = table.Column<string>(type: "text", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_appointments", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "record_fields",
                schema: "scheduling",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    label = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    kind = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    min = table.Column<decimal>(type: "numeric", nullable: true),
                    max = table.Column<decimal>(type: "numeric", nullable: true),
                    unit = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    order = table.Column<int>(type: "integer", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_record_fields", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "schedules",
                schema: "scheduling",
                columns: table => new
                {
                    specialist_id = table.Column<Guid>(type: "uuid", nullable: false),
                    windows = table.Column<string>(type: "jsonb", nullable: false),
                    time_off = table.Column<string>(type: "jsonb", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_schedules", x => x.specialist_id);
                });

            migrationBuilder.CreateIndex(
                name: "ix_appointments_created_at",
                schema: "scheduling",
                table: "appointments",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "ix_appointments_search_text",
                schema: "scheduling",
                table: "appointments",
                column: "search_text")
                .Annotation("Npgsql:IndexMethod", "gin")
                .Annotation("Npgsql:IndexOperators", new[] { "gin_trgm_ops" });

            migrationBuilder.CreateIndex(
                name: "ix_appointments_starts_at_id",
                schema: "scheduling",
                table: "appointments",
                columns: new[] { "starts_at", "id" });

            migrationBuilder.CreateIndex(
                name: "ix_appointments_status_starts_at",
                schema: "scheduling",
                table: "appointments",
                columns: new[] { "status", "starts_at" });

            migrationBuilder.CreateIndex(
                name: "ux_appointments_patient_slot",
                schema: "scheduling",
                table: "appointments",
                columns: new[] { "patient_id", "starts_at" },
                unique: true,
                filter: "status IN ('Pending', 'Accepted', 'Completed')");

            migrationBuilder.CreateIndex(
                name: "ux_appointments_specialist_slot",
                schema: "scheduling",
                table: "appointments",
                columns: new[] { "specialist_id", "starts_at" },
                unique: true,
                filter: "status IN ('Pending', 'Accepted', 'Completed')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "appointments",
                schema: "scheduling");

            migrationBuilder.DropTable(
                name: "record_fields",
                schema: "scheduling");

            migrationBuilder.DropTable(
                name: "schedules",
                schema: "scheduling");
        }
    }
}
