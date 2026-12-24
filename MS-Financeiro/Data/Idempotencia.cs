using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using DabarFinance.Financeiro.Api.DTOs;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace DabarFinance.Financeiro.Api.Data;

public static class Idempotencia
{
    public const string Lancamento = "LANCAMENTO";
    public const string Transferencia = "TRANSFERENCIA";

    public static string Hash(CadastrarMovimentacaoDTO dto) => Calcular(JsonSerializer.Serialize(new
    {
        dto.ContaId, Valor = dto.Valor.ToString("G29", CultureInfo.InvariantCulture), dto.Tipo,
        dto.Descricao, dto.DataMovimentacao, dto.CategoriaId
    }));

    public static string Hash(TransferirDTO dto) => Calcular(JsonSerializer.Serialize(new
    {
        dto.ContaOrigemId, dto.ContaDestinoId,
        Valor = dto.Valor.ToString("G29", CultureInfo.InvariantCulture)
    }));

    private static string Calcular(string dados) => Convert.ToHexString(
        SHA256.HashData(Encoding.UTF8.GetBytes(dados)));

    // A restrição UNIQUE serializa concorrentes inclusive em processos diferentes.
    // O registro e a operação financeira devem usar a mesma transação.
    public static async Task<(OperacaoIdempotente Registro, bool Nova)> ReservarAsync(
        FinanceiroDbContext context, long usuarioId, string tipo, Guid chave, string hash)
    {
        var inseridas = await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO operacoes_idempotentes (usuario_id, tipo_operacao, chave, hash_requisicao) VALUES ({usuarioId}, {tipo}, {chave}, {hash}) ON CONFLICT (usuario_id, tipo_operacao, chave) DO NOTHING");

        if (inseridas == 1)
            return (new OperacaoIdempotente
            {
                UsuarioId = usuarioId, TipoOperacao = tipo, Chave = chave, HashRequisicao = hash
            }, true);

        var existente = await context.OperacoesIdempotentes.AsNoTracking().SingleAsync(o =>
            o.UsuarioId == usuarioId && o.TipoOperacao == tipo && o.Chave == chave);
        return (existente, false);
    }

    public static async Task ConcluirAsync(FinanceiroDbContext context, long usuarioId,
        string tipo, Guid chave, long resultadoId)
    {
        var alteradas = await context.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE operacoes_idempotentes SET resultado_id = {resultadoId} WHERE usuario_id = {usuarioId} AND tipo_operacao = {tipo} AND chave = {chave}");
        if (alteradas != 1) throw new InvalidOperationException("Registro de idempotência não encontrado.");
    }
}
