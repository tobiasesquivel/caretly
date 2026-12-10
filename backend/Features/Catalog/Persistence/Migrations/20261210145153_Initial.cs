using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Clinica.Features.Catalog.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class Initial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "catalog");

            migrationBuilder.CreateTable(
                name: "insurances",
                schema: "catalog",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    normalized_name = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_insurances", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "specialties",
                schema: "catalog",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    normalized_name = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    description = table.Column<string>(type: "character varying(280)", maxLength: 280, nullable: true),
                    icon = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    default_minutes = table.Column<int>(type: "integer", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_specialties", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "specialist_specialties",
                schema: "catalog",
                columns: table => new
                {
                    specialist_id = table.Column<Guid>(type: "uuid", nullable: false),
                    specialty_id = table.Column<Guid>(type: "uuid", nullable: false),
                    minutes = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_specialist_specialties", x => new { x.specialist_id, x.specialty_id });
                    table.ForeignKey(
                        name: "fk_specialist_specialties_specialties_specialty_id",
                        column: x => x.specialty_id,
                        principalSchema: "catalog",
                        principalTable: "specialties",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_insurances_normalized_name",
                schema: "catalog",
                table: "insurances",
                column: "normalized_name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_specialist_specialties_specialty_id",
                schema: "catalog",
                table: "specialist_specialties",
                column: "specialty_id");

            migrationBuilder.CreateIndex(
                name: "ix_specialties_normalized_name",
                schema: "catalog",
                table: "specialties",
                column: "normalized_name",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "insurances",
                schema: "catalog");

            migrationBuilder.DropTable(
                name: "specialist_specialties",
                schema: "catalog");

            migrationBuilder.DropTable(
                name: "specialties",
                schema: "catalog");
        }
    }
}
