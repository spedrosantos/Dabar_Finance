using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/instituicoes")]
public class InstituicoesController : ControllerBase
{
    [HttpGet]
    public string Listar(){

        return "instituicoes";
    }
}