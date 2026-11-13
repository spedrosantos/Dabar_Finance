using System.ComponentModel.DataAnnotations.Schema;

namespace DabarFinance.Financeiro.Api.Entities;
[Table("usuarios")]
public class Usuario
{
    [Column("id")]
    public long Id { get; set; }
    [Column("nome")]
    public string Nome { get; set; } = string.Empty;
    [Column("email")]
    public string Email { get; set; } = string.Empty;
    [Column("criado_em")]
    public DateTimeOffset CriadoEm { get; set; }
    [Column("senha_hash")]
    public string SenhaHash { get; set; } = string.Empty;
}