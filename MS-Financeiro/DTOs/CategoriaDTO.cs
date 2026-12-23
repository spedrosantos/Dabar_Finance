using System.ComponentModel.DataAnnotations;

namespace DabarFinance.Financeiro.Api.DTOs;

public class CategoriaDTO
{
    [Required]
    [StringLength(80, MinimumLength = 2)]
    public string Nome { get; set; } = string.Empty;

    [Required]
    public string Tipo { get; set; } = string.Empty;
}