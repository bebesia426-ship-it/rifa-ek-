export default async function handler(req, res) {
    // Só aceita requisições do tipo POST (envio de dados)
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Método não permitido' });
    }

    const { nome, valor, descricao, numero } = req.body;

    // URL oficial da API do Mercado Pago para criar pagamentos
    const url = 'https://api.mercadopago.com/v1/payments';
    
    const options = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            // O token ficará escondido nas Variáveis de Ambiente da hospedagem!
            'Authorization': `Bearer ${process.env.MP_ACCESS_TOKEN}`, 
            // Uma chave única para evitar que o mesmo Pix seja gerado duas vezes por acidente
            'X-Idempotency-Key': `${Date.now()}-${numero}` 
        },
        body: JSON.stringify({
            transaction_amount: Number(valor),
            description: descricao,
            payment_method_id: 'pix',
            payer: {
                email: "comprador@rifaek.com", // O Mercado Pago exige um e-mail, geramos um automático
                first_name: nome
            }
        })
    };

    try {
        const response = await fetch(url, options);
        const data = await response.json();
        
        // Se der erro no Mercado Pago
        if (!response.ok) {
            console.error("Erro do MP:", data);
            return res.status(400).json({ error: 'Falha ao processar com o Mercado Pago' });
        }

        // Devolve os dados do Pix para o seu front-end (index.html)
        res.status(200).json({
            id_pagamento: data.id,
            qr_code: data.point_of_interaction.transaction_data.qr_code,
            qr_code_base64: data.point_of_interaction.transaction_data.qr_code_base64
        });

    } catch (error) {
        console.error("Erro interno:", error);
        res.status(500).json({ error: 'Erro interno no servidor' });
    }
}
