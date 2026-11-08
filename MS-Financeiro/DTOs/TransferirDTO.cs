using System.ComponentModel.DataAnnotations;

namespace DabarFinance.Financeiro.Api.DTOs;

public class TransferirDTO
{
    [Required]
    public long ContaOrigemId { get; set; }
    [Required]
    public long ContaDestinoId { get; set; }
    [Required]
    public decimal Valor { get; set; }
}