import { Collection, ObjectId } from "mongodb";
import { getDb } from "../../config/database";
import { Foto } from "./foto.model";

export class FotoRepository {

    private static indiceListo: Promise<string> | null = null;

    private collection(): Collection<Foto> {
        const collection = getDb().collection<Foto>("fotos");
        if (!FotoRepository.indiceListo) {
            FotoRepository.indiceListo = collection.createIndex({ puntoId: 1 });
        }
        return collection;
    }

    async create(data: Omit<Foto, "_id">): Promise<Foto> {
        const result = await this.collection().insertOne(data as Foto);
        return { _id: result.insertedId, ...data };
    }

    async findById(id: ObjectId): Promise<Foto | null> {
        return this.collection().findOne({ _id: id });
    }

    async delete(id: ObjectId): Promise<void> {
        await this.collection().deleteOne({ _id: id });
    }

    // Al borrar un punto se borran todas sus fotos.
    async deleteByPunto(puntoId: ObjectId): Promise<void> {
        await this.collection().deleteMany({ puntoId });
    }
}
