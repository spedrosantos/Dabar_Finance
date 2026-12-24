using System.ComponentModel.DataAnnotations.Schema;

namespace DabarFinance.Financeiro.Api.Entities;

[Table("solicitacoes_cadastro")]
public class SolicitacaoCadastro
{
    [Column("email")]
    public string Email { get; set; } = string.Empty;
    [Column("nome")]
    public string Nome { get; set; } = string.Empty;
    [Column("token_hash")]
    public string TokenHash { get; set; } = string.Empty;
    [Column("expira_em")]
    public DateTimeOffset ExpiraEm { get; set; }
}
