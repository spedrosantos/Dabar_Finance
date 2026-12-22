using System.ComponentModel.DataAnnotations.Schema;

namespace DabarFinance.Financeiro.Api.Entities;

[Table("contas")]
public class Conta
{
    [Column("id")]
    public long Id { get; set; }
    [Column("usuario_id")]
    public long UsuarioId { get; set; }
    [Column("instituicao_id")]
    public long? InstituicaoId { get; set; }
    [Column("nome")]
    public string Nome { get; set; } = string.Empty;
    [Column("tipo")]
    public string Tipo { get; set; } = string.Empty;
    [Column("agencia")]
    public string? Agencia { get; set; }
    [Column("numero")]
    public string? Numero { get; set; }
    [Column("criada_em")]
    public DateTimeOffset CriadaEm { get; set; }
    [Column("ativa")]
    public bool Ativa { get; set; } = true;
}