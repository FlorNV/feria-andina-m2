Situación Código Qué devuelve
Todo bien 200 La lista de productos (puede estar vacía)
Faltan datos o tienen mal
formato

400 { error: "cooperativaId inválido" }

La cooperativa no existe 404 { error: "Cooperativa no encontrada" }
Falla algo del servidor 500 Un mensaje genérico. El detalle va al log, nunca al

cliente
