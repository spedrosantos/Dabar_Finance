using System.ComponentModel.DataAnnotations;

namespace DabarFinance.Financeiro.Api.DTOs;

public class CadastrarMovimentacaoDTO
{
    [Required]
    public long ContaId { get; set; }
    [Required]
    public decimal Valor { get; set; }
    [Required]
    public string Tipo { get; set; } = string.Empty;
    [Required]
    public string Descricao { get; set; } = string.Empty;
    [Required]
    public DateOnly DataMovimentacao { get; set; }
    [Required]
    public long? CategoriaId { get; set; }
}