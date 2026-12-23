using System.ComponentModel.DataAnnotations.Schema;

namespace DabarFinance.Financeiro.Api.Entities;

[Table("movimentacoes")]

public class Movimentacao
{
    [Column("id")]
    public long Id { get; set; }
    [Column("conta_id")]
    public long ContaId { get; set; }
    [Column("valor")]
    public decimal Valor { get; set; }
    [Column("tipo")]
    public string Tipo { get; set; } = string.Empty;
    [Column("descricao")]
    public string Descricao { get; set; } = string.Empty;
    [Column("criada_em")]
    public DateTimeOffset CriadaEm { get; set; }
    [Column("data_movimentacao")]
    public DateOnly DataMovimentacao { get; set; }
    [Column("transferencia_id")]
    public Guid? TransferenciaId { get; set; }
    [Column("categoria_id")]
    public long? CategoriaId { get; set; }
    [Column("categoria_nome")]
    public string CategoriaNome { get; set; } = string.Empty;

}