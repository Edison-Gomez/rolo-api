import bcrypt from "bcryptjs";
import { MongoServerError, ObjectId } from "mongodb";
import { BadRequestError, ConflictError, NotFoundError, UnauthorizedError } from "../../shared/errors/AppError";
import { firmarToken } from "../../shared/auth/token";
import { LoginDTO, RegistroDTO, SesionRespuesta, Usuario, UsuarioRespuesta, aRespuestaUsuario } from "./usuario.model";
import { UsuarioRepository } from "./usuario.repository";

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MINIMA = 8;
const VUELTAS_BCRYPT = 10;

export class AuthService {

    private readonly usuarioRepository = new UsuarioRepository();

    async registro(data: RegistroDTO): Promise<SesionRespuesta> {
        const nombre = this.texto(data?.nombre, "nombre");
        if (nombre.length < 2 || nombre.length > 40) {
            throw new BadRequestError("El nombre debe tener entre 2 y 40 caracteres");
        }
        const email = this.correo(data?.email);
        const password = this.texto(data?.password, "password", false);
        if (password.length < PASSWORD_MINIMA || password.length > 72) {
            throw new BadRequestError(`La contraseña debe tener entre ${PASSWORD_MINIMA} y 72 caracteres`);
        }

        if (await this.usuarioRepository.findByEmail(email)) {
            throw new ConflictError("Ya existe una cuenta con ese correo");
        }

        const ahora = new Date();
        try {
            const usuario = await this.usuarioRepository.create({
                nombre,
                email,
                passwordHash: await bcrypt.hash(password, VUELTAS_BCRYPT),
                createdAt: ahora,
                updatedAt: ahora,
            });
            return this.sesion(usuario);
        } catch (error) {
            // Dos registros al mismo tiempo con el mismo correo: lo frena el índice único.
            if (error instanceof MongoServerError && error.code === 11000) {
                throw new ConflictError("Ya existe una cuenta con ese correo");
            }
            throw error;
        }
    }

    async login(data: LoginDTO): Promise<SesionRespuesta> {
        const email = this.correo(data?.email);
        const password = this.texto(data?.password, "password", false);
        const usuario = await this.usuarioRepository.findByEmail(email);
        // Mismo mensaje si no existe el correo o si la contraseña está mal: no se revela cuál falló.
        if (!usuario || !(await bcrypt.compare(password, usuario.passwordHash))) {
            throw new UnauthorizedError("Correo o contraseña incorrectos");
        }
        return this.sesion(usuario);
    }

    async yo(id: string): Promise<UsuarioRespuesta> {
        const usuario = ObjectId.isValid(id) ? await this.usuarioRepository.findById(new ObjectId(id)) : null;
        if (!usuario) {
            throw new NotFoundError("La cuenta ya no existe");
        }
        return aRespuestaUsuario(usuario);
    }

    private sesion(usuario: Usuario): SesionRespuesta {
        const respuesta = aRespuestaUsuario(usuario);
        return { token: firmarToken({ id: respuesta.id, nombre: respuesta.nombre }), usuario: respuesta };
    }

    private correo(valor: unknown): string {
        const email = this.texto(valor, "email").toLowerCase();
        if (!CORREO_VALIDO.test(email) || email.length > 120) {
            throw new BadRequestError("El correo no es válido");
        }
        return email;
    }

    private texto(valor: unknown, campo: string, recortar = true): string {
        if (typeof valor !== "string" || !valor.trim()) {
            throw new BadRequestError(`El campo '${campo}' es obligatorio`);
        }
        return recortar ? valor.trim() : valor;
    }
}
