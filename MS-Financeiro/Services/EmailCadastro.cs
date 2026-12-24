using System.Net;
using System.Net.Mail;

namespace DabarFinance.Financeiro.Api.Services;

public class EmailCadastro(IConfiguration configuracao, IWebHostEnvironment ambiente)
{
    public bool Configurado
    {
        get
        {
            var baseUrl = configuracao["Cadastro:UrlBase"];
            return !string.IsNullOrWhiteSpace(configuracao["Cadastro:Smtp:Host"]) &&
                !string.IsNullOrWhiteSpace(configuracao["Cadastro:Smtp:Remetente"]) &&
                Uri.TryCreate(baseUrl, UriKind.Absolute, out var url) &&
                (ambiente.IsDevelopment() || url.Scheme == Uri.UriSchemeHttps);
        }
    }

    public async Task EnviarAsync(string email, string token)
    {
        var baseUrl = configuracao["Cadastro:UrlBase"];
        if (!Configurado || !Uri.TryCreate(baseUrl, UriKind.Absolute, out var url))
            throw new InvalidOperationException("Configuração de e-mail do cadastro inválida.");

        var endereco = new Uri(url, $"/confirmar-cadastro?token={Uri.EscapeDataString(token)}");
        using var mensagem = new MailMessage(
            configuracao["Cadastro:Smtp:Remetente"]!, email,
            "Confirmação de cadastro - Dabar Finance",
            $"Se você solicitou cadastro, acesse o link para concluí-lo: {endereco}\n" +
            "Se já possui conta ou não fez a solicitação, ignore esta mensagem.");

        using var smtp = new SmtpClient(configuracao["Cadastro:Smtp:Host"],
            int.TryParse(configuracao["Cadastro:Smtp:Porta"], out var porta) ? porta : 587)
        {
            EnableSsl = true,
            Timeout = 10000
        };
        var usuario = configuracao["Cadastro:Smtp:Usuario"];
        if (!string.IsNullOrWhiteSpace(usuario))
            smtp.Credentials = new NetworkCredential(usuario, configuracao["Cadastro:Smtp:Senha"]);

        await smtp.SendMailAsync(mensagem);
    }
}
