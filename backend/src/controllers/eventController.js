import {
    createEvent,
    getUpcomingEvents,
    searchEvents,
    updateEvent,
    deleteEvent,
    addEventSeats
} from "../services/eventService.js";

const create = async (req, res, next) => {
    try {
        const event = await createEvent(req.body);

        return res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: event
        });
    } catch (error) {
        next(error);
    }
};

const getAll = async (req, res, next) => {
    try {
        const result = await getUpcomingEvents(req.validatedQuery || req.query);

        return res.status(200).json({
            success: true,
            data: result.events,
            pagination: result.pagination
        });
    } catch (error) {
        next(error);
    }
};

const search = async (req, res, next) => {
    try {
        const result = await searchEvents(req.validatedQuery || req.query);

        return res.status(200).json({
            success: true,
            data: result.events,
            pagination: result.pagination
        });
    } catch (error) {
        next(error);
    }
};

const update = async (req, res, next) => {
    try {
        const event = await updateEvent(req.params.id, req.body);

        return res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: event
        });
    } catch (error) {
        next(error);
    }
};

const remove = async (req, res, next) => {
    try {
        await deleteEvent(req.params.id);

        return res.status(200).json({
            success: true,
            message: "Event deleted successfully"
        });
    } catch (error) {
        next(error);
    }
};

const addSeats = async (req, res, next) => {
    try {
        const event = await addEventSeats(req.params.id, req.body.seats);

        return res.status(200).json({
            success: true,
            message: "Seats added successfully",
            data: event
        });
    } catch (error) {
        next(error);
    }
};

export {
    create,
    getAll,
    search,
    update,
    remove,
    addSeats
};
