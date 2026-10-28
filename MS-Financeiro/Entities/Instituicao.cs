using System.ComponentModel.DataAnnotations.Schema;

namespace DabarFinance.Financeiro.Api.Entities;
[Table("instituicoes")]
public class Instituicao
{
    [Column("id")]
    public long Id { get; set; }
    [Column("nome")]
    public string Nome { get; set; } = string.Empty;
    [Column("compe")]
    public string? Compe { get; set; }
}