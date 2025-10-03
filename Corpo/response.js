// Garante que o script só vai rodar depois que todo o HTML for carregado
document.addEventListener('DOMContentLoaded', () => {

    // --- Módulo do Carrossel ---
    function inicializarCarrossel() {
        const secaoCarrossel = document.querySelector('#como-funciona');
        if (!secaoCarrossel) return;

        const wrapper = secaoCarrossel.querySelector('.carrossel-wrapper');
        const slides = secaoCarrossel.querySelectorAll('.carrossel-slide');
        const prevBtn = secaoCarrossel.querySelector('.prev-btn');
        const nextBtn = secaoCarrossel.querySelector('.next-btn');
        const dots = secaoCarrossel.querySelectorAll('.dot');

        let currentIndex = 0;
        const totalSlides = slides.length;

        function updateCarrossel() {
            wrapper.style.transform = `translateX(-${currentIndex * 100}%)`;
            dots.forEach((dot, index) => {
                dot.classList.toggle('active', index === currentIndex);
            });
        }

        nextBtn.addEventListener('click', () => {
            currentIndex = (currentIndex + 1) % totalSlides;
            updateCarrossel();
        });

        prevBtn.addEventListener('click', () => {
            currentIndex = (currentIndex - 1 + totalSlides) % totalSlides;
            updateCarrossel();
        });

        dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                currentIndex = index;
                updateCarrossel();
            });
        });

        updateCarrossel();
    }

    // --- Módulo do Formulário de Simulação ---
    function inicializarFormulario() {
        const form = document.getElementById('form-simulacao');
        if (!form) return;

        const checkboxParticipante = document.getElementById('incluir-participante');
        const camposParticipante = document.getElementById('campos-participante');
        const nomeInput = document.getElementById('nome-participante');
        const rendaInput = document.getElementById('renda-participante');
        const resultadoContainer = document.getElementById('resultado-simulacao');
        const detalhesResultado = document.getElementById('detalhes-simulacao');

        // Estado inicial acessibilidade
        camposParticipante.setAttribute('aria-hidden', 'true');
        camposParticipante.style.display = 'none';

        checkboxParticipante.addEventListener('change', function () {
            const isChecked = checkboxParticipante.checked;
            camposParticipante.style.display = isChecked ? 'block' : 'none';
            camposParticipante.setAttribute('aria-hidden', !isChecked);
            nomeInput.required = isChecked;
            rendaInput.required = isChecked;
            if (!isChecked) {
                nomeInput.value = '';
                rendaInput.value = '';
            }
        });

        // Variável para guardar o último resultado da simulação
        let ultimoResultado = null;

        form.addEventListener('submit', (event) => {
            event.preventDefault();

            // Coleta de dados do formulário
            const valorImovel = parseFloat(document.getElementById('valor-imovel').value);
            const entrada = parseFloat(document.getElementById('entrada').value);
            const prazoAnos = parseInt(document.getElementById('prazo').value);
            const sistema = document.getElementById('sistema').value;

            if (entrada >= valorImovel) {
                detalhesResultado.innerHTML = `<p style="color: red;">O valor da entrada deve ser menor que o valor do imóvel.</p>`;
                resultadoContainer.style.display = 'block';
                return;
            }

            const valorFinanciado = valorImovel - entrada;
            const prazoMeses = prazoAnos * 12;
            const taxaJurosAnual = 9;
            const taxaJurosMensal = Math.pow(1 + (taxaJurosAnual / 100), 1 / 12) - 1;

            let resultadoHTML = '';
            let resultadoSAC = null;
            let resultadoPRICE = null;

            if (sistema === 'SAC' || sistema === 'AMBOS') {
                resultadoSAC = calcularSAC(valorFinanciado, prazoMeses, taxaJurosMensal);
                resultadoHTML += gerarTabelaResultado('SAC', resultadoSAC);
            }
            if (sistema === 'PRICE' || sistema === 'AMBOS') {
                resultadoPRICE = calcularPRICE(valorFinanciado, prazoMeses, taxaJurosMensal);
                resultadoHTML += gerarTabelaResultado('PRICE', resultadoPRICE);
            }

            // Guarda o resultado para uso posterior (PDF)
            ultimoResultado = {
                sac: resultadoSAC,
                price: resultadoPRICE
            };

            detalhesResultado.innerHTML = resultadoHTML;
            resultadoContainer.style.display = 'block';

            // Mostra os botões de ação se existirem
            const acoes = document.getElementById('acoes-resultado');
            if (acoes) acoes.style.display = 'block';
        });

        // Botão de baixar PDF
        const btnBaixarPDF = document.getElementById('btn-baixar-pdf');
        if (btnBaixarPDF) {
            btnBaixarPDF.addEventListener('click', function () {
                if (!ultimoResultado || (!ultimoResultado.sac && !ultimoResultado.price)) {
                    alert('Primeiro, realize uma simulação.');
                    return;
                }

                const params = new URLSearchParams();
                if (ultimoResultado.sac) {
                    params.append('sac_primeira', ultimoResultado.sac.primeiraParcela);
                    params.append('sac_ultima', ultimoResultado.sac.ultimaParcela);
                    params.append('sac_total', ultimoResultado.sac.totalPago);
                }
                if (ultimoResultado.price) {
                    params.append('price_primeira', ultimoResultado.price.primeiraParcela);
                    params.append('price_ultima', ultimoResultado.price.ultimaParcela);
                    params.append('price_total', ultimoResultado.price.totalPago);
                }

                window.open(`http://localhost:3000/gerar-pdf?${params.toString()}`);
            });
        }

        const formatarMoeda = (valor) => {
            return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        };

        function calcularSAC(valor, meses, taxa) {
            let saldoDevedor = valor;
            let totalPago = 0;
            const amortizacao = valor / meses;
            const parcelas = [];

            for (let i = 0; i < meses; i++) {
                const juros = saldoDevedor * taxa;
                const parcela = amortizacao + juros;
                parcelas.push(parcela);
                totalPago += parcela;
                saldoDevedor -= amortizacao;
            }

            return {
                primeiraParcela: parcelas[0],
                ultimaParcela: parcelas[parcelas.length - 1],
                totalPago: totalPago
            };
        }

        function calcularPRICE(valor, meses, taxa) {
            const fator = (taxa * Math.pow(1 + taxa, meses)) / (Math.pow(1 + taxa, meses) - 1);
            const parcelaFixa = valor * fator;
            const totalPago = parcelaFixa * meses;

            return {
                primeiraParcela: parcelaFixa,
                ultimaParcela: parcelaFixa,
                totalPago: totalPago
            };
        }

        function gerarTabelaResultado(sistema, resultado) {
            return `
                <div class="resultado-bloco">
                    <h4>Sistema ${sistema}</h4>
                    <p><strong>Primeira Parcela:</strong> ${formatarMoeda(resultado.primeiraParcela)}</p>
                    <p><strong>Última Parcela:</strong> ${formatarMoeda(resultado.ultimaParcela)}</p>
                    <p><strong>Total Pago:</strong> ${formatarMoeda(resultado.totalPago)}</p>
                </div>
            `;
        }
    }

    inicializarCarrossel();
    inicializarFormulario();

    // Variável global para guardar o último resultado
    let ultimoResultado = null;

    // Exponha ultimoResultado para outros módulos se necessário
    window.setUltimoResultado = function(resultado) {
        ultimoResultado = resultado;
    };

    // Email UI logic
    const containerEmail = document.getElementById('container-email');
    const feedbackEmail = document.getElementById('feedback-email');

    // Listener para mostrar o campo de e-mail
    document.getElementById('btn-mostrar-email').addEventListener('click', function() {
        containerEmail.style.display = 'block';
    });

    // Listener para confirmar e enviar o e-mail
    document.getElementById('btn-confirmar-envio').addEventListener('click', function() {
        const email = document.getElementById('input-email').value;

        // Validação simples de e-mail
        if (!email || !email.includes('@')) {
            feedbackEmail.textContent = 'Por favor, insira um e-mail válido.';
            feedbackEmail.style.color = 'red';
            return;
        }

        if (!ultimoResultado) {
            alert('Primeiro, realize uma simulação.');
            return;
        }

        feedbackEmail.textContent = 'Enviando...';
        feedbackEmail.style.color = 'blue';

        // Prepara os dados para enviar ao backend
        const dadosEmail = {
            destinatario: email,
            resultado: ultimoResultado
        };

        // Usa o fetch para chamar o endpoint de e-mail
        fetch('http://localhost:3000/enviar-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dadosEmail)
        })
        .then(response => response.json())
        .then(data => {
            feedbackEmail.textContent = data.message;
            feedbackEmail.style.color = 'green';
        })
        .catch(error => {
            feedbackEmail.textContent = 'Erro ao enviar o e-mail.';
            feedbackEmail.style.color = 'red';
            console.error('Erro:', error);
        });
    });
});
