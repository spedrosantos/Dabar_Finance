using System.ComponentModel.DataAnnotations.Schema;

namespace DabarFinance.Financeiro.Api.Entities;

[Table("operacoes_idempotentes")]
public class OperacaoIdempotente
{
    [Column("usuario_id")]
    public long UsuarioId { get; set; }
    [Column("tipo_operacao")]
    public string TipoOperacao { get; set; } = string.Empty;
    [Column("chave")]
    public Guid Chave { get; set; }
    [Column("hash_requisicao")]
    public string HashRequisicao { get; set; } = string.Empty;
    [Column("resultado_id")]
    public long? ResultadoId { get; set; }
}
