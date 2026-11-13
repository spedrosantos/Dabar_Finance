using System.ComponentModel.DataAnnotations;

namespace DabarFinance.Financeiro.Api.DTOs;
public class CadastrarUsuarioDTO
{
    [Required]
    public string Nome { get; set; } = string.Empty;
    
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Senha { get; set; } = string.Empty;
}