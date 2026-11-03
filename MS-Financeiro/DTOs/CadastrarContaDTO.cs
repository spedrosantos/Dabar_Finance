using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DabarFinance.Financeiro.Api.DTOs;

public class CadastrarContaDTO
{
    [Required]
    public long UsuarioId { get; set; }
    public long? InstituicaoId { get; set; }
    [Required]
    public string Nome { get; set; } = string.Empty;
    [Required]
    public string Tipo { get; set; } = string.Empty;
    public string? Agencia { get; set; }
    public string? Numero { get; set; }
}