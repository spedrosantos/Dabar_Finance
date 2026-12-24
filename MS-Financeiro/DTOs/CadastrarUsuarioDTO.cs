using System.ComponentModel.DataAnnotations;

namespace DabarFinance.Financeiro.Api.DTOs;
public class CadastrarUsuarioDTO
{
    [Required]
    [StringLength(120)]
    public string Nome { get; set; } = string.Empty;
    
    [Required]
    [EmailAddress]
    [StringLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(8, ErrorMessage = "A senha deve ter pelo menos 8 caracteres.")]
    [MaxLength(128)]
    public string Senha { get; set; } = string.Empty;
}
