import mongoose from "mongoose";

const runInTransaction = async (work) => {
    const session = await mongoose.startSession();

    try {
        let result;
        await session.withTransaction(async () => {
            result = await work(session);
        });
        return result;
    } finally {
        await session.endSession();
    }
};

export default runInTransaction;
