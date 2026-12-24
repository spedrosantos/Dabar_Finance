using System.ComponentModel.DataAnnotations.Schema;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace DabarFinance.Financeiro.Api.Data;

public class FinanceiroDbContext : DbContext
{
    public FinanceiroDbContext(
        DbContextOptions<FinanceiroDbContext> options
    ) : base(options)
    {
        
    }
    public DbSet<Instituicao> Instituicoes { get; set; }
    public DbSet<Usuario> Usuarios { get; set; }
    public DbSet<Conta> Contas { get; set; }
    public DbSet<Movimentacao> Movimentacoes { get; set; }
    public DbSet<Categoria> Categorias { get; set; }
    public DbSet<OperacaoIdempotente> OperacoesIdempotentes { get; set; }
    public DbSet<SolicitacaoCadastro> SolicitacoesCadastro { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.Entity<OperacaoIdempotente>()
        .HasKey(o => new { o.UsuarioId, o.TipoOperacao, o.Chave });
    modelBuilder.Entity<SolicitacaoCadastro>().HasKey(s => s.Email);
    modelBuilder.Entity<Usuario>()
    .Property(u => u.CriadoEm)
    .HasDefaultValueSql("NOW()");

    modelBuilder.Entity<Conta>()
    .Property(c => c.CriadaEm)
    .HasDefaultValueSql("NOW()");

    modelBuilder.Entity<Movimentacao>()
    .Property(m => m.CriadaEm)
    .HasDefaultValueSql("NOW()");

    modelBuilder.Entity<Categoria>()
    .Property(c => c.CriadaEm)
    .HasDefaultValueSql("NOW()");

    base.OnModelCreating(modelBuilder);
}
}