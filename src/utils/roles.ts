/**
 * Constantes e etiquetas de perfis de utilizador (`users.role`).
 *   0 = Cliente
 *   1 = Admin
 *   2 = Guia
 */
export const ROLES = {
    CLIENTE: 0,
    ADMIN: 1,
    GUIA: 2,
} as const;

export type RoleValue = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<number, string> = {
    [ROLES.CLIENTE]: 'Cliente',
    [ROLES.ADMIN]: 'Administrador',
    [ROLES.GUIA]: 'Guia',
};

export function obterEtiquetaRole(role: number): string {
    return ROLE_LABELS[role] ?? `Outro (${role})`;
}
