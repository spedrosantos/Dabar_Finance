using System.ComponentModel.DataAnnotations;

namespace DabarFinance.Financeiro.Api.DTOs;

public class ConfirmarCadastroDTO
{
    [Required]
    [RegularExpression("^[0-9a-fA-F]{64}$")]
    public string Token { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    [MaxLength(128)]
    public string Senha { get; set; } = string.Empty;
}
