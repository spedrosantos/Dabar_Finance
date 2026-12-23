
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    OnInit,
    signal
} from '@angular/core';

import {
    Categorias as CategoriasService,
    Categoria,
    CategoriaDTO
} from '../../core/services/categorias';

import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-categorias',
    imports: [FormsModule],
    templateUrl: './categorias.html',
    styleUrl: './categorias.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Categorias implements OnInit {

    private readonly categoriasService = inject(CategoriasService);

    readonly listaCategorias = signal<Categoria[]>([]);

    readonly filtroDespesas = signal('');
    readonly filtroReceitas = signal('');

    readonly categoriasDespesas = computed(() => {
        const filtro = this.filtroDespesas().trim().toLowerCase();

        return this.listaCategorias().filter(categoria =>
            categoria.tipo === 'DESPESA' &&
            categoria.nome.toLowerCase().includes(filtro)
        );
    });

    readonly categoriasReceitas = computed(() => {
        const filtro = this.filtroReceitas().trim().toLowerCase();

        return this.listaCategorias().filter(categoria =>
            categoria.tipo === 'RECEITA' &&
            categoria.nome.toLowerCase().includes(filtro)
        );
    });

    readonly carregando = signal(true);
    readonly erro = signal(false);

    readonly formularioAberto = signal(false);
    readonly salvando = signal(false);

    readonly categoriaEditandoId = signal<number | null>(null);

    readonly erroCadastro = signal('');
    readonly erroAcao = signal('');

    readonly processandoCategoriaId = signal<number | null>(null);

    nomeCategoria = '';
    tipoCategoria: 'RECEITA' | 'DESPESA' = 'DESPESA';

    ngOnInit(): void {
        this.carregarCategorias();
    }

    carregarCategorias(): void {
        this.carregando.set(true);
        this.erro.set(false);

        this.categoriasService.listar().subscribe({
            next: (categorias) => {
                this.listaCategorias.set(categorias);
                this.carregando.set(false);
            },
            error: (erro) => {
                console.error('Erro ao carregar categorias:', erro);
                this.erro.set(true);
                this.carregando.set(false);
            }
        });
    }

    abrirFormulario(): void {
        this.limparFormulario();
        this.formularioAberto.set(true);
    }

    editarCategoria(categoria: Categoria): void {
        this.limparFormulario();

        this.categoriaEditandoId.set(categoria.id);
        this.nomeCategoria = categoria.nome;
        this.tipoCategoria = categoria.tipo;

        this.formularioAberto.set(true);
    }

    fecharFormulario(): void {
        this.formularioAberto.set(false);
        this.limparFormulario();
    }


    salvarCategoria(): void {
        this.erroCadastro.set('');

        if (!this.nomeCategoria.trim()) {
            this.erroCadastro.set('Informe o nome da categoria.');
            return;
        }

        const dto: CategoriaDTO = {
            nome: this.nomeCategoria.trim(),
            tipo: this.tipoCategoria
        };

        this.salvando.set(true);

        const id = this.categoriaEditandoId();

        const aoSalvar = () => {
            this.salvando.set(false);
            this.fecharFormulario();
            this.carregarCategorias();
        };

        const aoFalhar = (erro: any) => {
            console.error('Erro ao salvar categoria:', erro);

            if (erro.status === 409) {
                this.erroCadastro.set(
                    erro.error || 'Já existe uma categoria com esse nome e tipo, ou ela possui movimentações vinculadas.'
                );
            } else {
                this.erroCadastro.set('Não foi possível salvar a categoria.');
            }

            this.salvando.set(false);
        };

        if (id === null) {
            this.categoriasService.cadastrar(dto).subscribe({
                next: aoSalvar,
                error: aoFalhar
            });
        } else {
            this.categoriasService.atualizar(id, dto).subscribe({
                next: aoSalvar,
                error: aoFalhar
            });
        }
    }


    excluirCategoria(categoria: Categoria): void {
        if (!confirm(`Deseja excluir a categoria "${categoria.nome}"?`)) {
            return;
        }

        this.erroAcao.set('');
        this.processandoCategoriaId.set(categoria.id);

        this.categoriasService.excluir(categoria.id).subscribe({
            next: () => {
                this.processandoCategoriaId.set(null);
                this.carregarCategorias();
            },
            error: (erro) => {
                console.error('Erro ao excluir categoria:', erro);

                if (erro.status === 409) {
                    this.erroAcao.set(
                        `A categoria "${categoria.nome}" possui movimentações vinculadas e não pode ser excluída.`
                    );
                } else {
                    this.erroAcao.set('Não foi possível excluir a categoria.');
                }

                this.processandoCategoriaId.set(null);
            }
        });
    }

    limparFormulario(): void {
        this.nomeCategoria = '';
        this.tipoCategoria = 'DESPESA';
        this.categoriaEditandoId.set(null);
        this.erroCadastro.set('');
    }
}
