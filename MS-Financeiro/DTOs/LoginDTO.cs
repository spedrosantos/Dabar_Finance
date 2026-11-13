using System.ComponentModel.DataAnnotations;

namespace DabarFinance.Financeiro.Api.DTOs;
public class LoginDTO
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
    
    [Required]
    public string Senha { get; set; } = string.Empty;
}