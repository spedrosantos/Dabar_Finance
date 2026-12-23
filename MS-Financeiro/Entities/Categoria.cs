
using System.ComponentModel.DataAnnotations.Schema;

namespace DabarFinance.Financeiro.Api.Entities;

[Table("categorias")]
public class Categoria
{
    [Column("id")]
    public long Id { get; set; }

    [Column("usuario_id")]
    public long UsuarioId { get; set; }

    [Column("nome")]
    public string Nome { get; set; } = string.Empty;

    [Column("tipo")]
    public string Tipo { get; set; } = string.Empty;

    [Column("criada_em")]
    public DateTimeOffset CriadaEm { get; set; }
}
