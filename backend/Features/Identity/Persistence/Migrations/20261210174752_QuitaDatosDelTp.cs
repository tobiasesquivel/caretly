using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Clinica.Features.Identity.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class QuitaDatosDelTp : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "second_image_file_id",
                schema: "identity",
                table: "accounts");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "second_image_file_id",
                schema: "identity",
                table: "accounts",
                type: "uuid",
                nullable: true);
        }
    }
}
