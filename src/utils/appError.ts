/**
 * Classe de erro operacional da aplicação.
 * Permite lançar erros com código HTTP específico a partir dos serviços/controllers
 * para serem tratados de forma uniforme pelo middleware global de erros.
 */
export class AppError extends Error {
    public readonly statusCode: number;
    public readonly details?: unknown;

    constructor(message: string, statusCode = 400, details?: unknown) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.details = details;
    }
}
