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
    [MinLength(8, ErrorMessage = "A senha deve ter pelo menos 8 caracteres.")]
    public string Senha { get; set; } = string.Empty;
}