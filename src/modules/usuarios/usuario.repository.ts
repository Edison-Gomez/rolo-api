import { Collection, ObjectId } from "mongodb";
import { getDb } from "../../config/database";
import { Usuario } from "./usuario.model";

export class UsuarioRepository {

    // El correo es único: MongoDB no deja crear dos cuentas con el mismo.
    private static indiceListo: Promise<string> | null = null;

    private collection(): Collection<Usuario> {
        const collection = getDb().collection<Usuario>("usuarios");
        if (!UsuarioRepository.indiceListo) {
            UsuarioRepository.indiceListo = collection.createIndex({ email: 1 }, { unique: true });
        }
        return collection;
    }

    async create(data: Omit<Usuario, "_id">): Promise<Usuario> {
        const collection = this.collection();
        await UsuarioRepository.indiceListo;
        const result = await collection.insertOne(data as Usuario);
        return { _id: result.insertedId, ...data };
    }

    async findByEmail(email: string): Promise<Usuario | null> {
        return this.collection().findOne({ email });
    }

    async findById(id: ObjectId): Promise<Usuario | null> {
        return this.collection().findOne({ _id: id });
    }
}
