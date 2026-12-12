import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import connectDB from "../config/database.js";
import User from "../models/User.js";
import Event from "../models/Event.js";
import Booking from "../models/Booking.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const daysFromNow = (days, hour = 19, minute = 0) => {
    const date = new Date(Date.now() + days * DAY_MS);
    date.setHours(hour, minute, 0, 0);
    return date;
};

const SEED_USERS = [
    {
        name: "Demo User",
        email: "demo.user@stagepass.dev",
        password: "Password123!",
        role: "USER"
    },
    {
        name: "Priya Patel",
        email: "priya.patel@stagepass.dev",
        password: "Password123!",
        role: "USER"
    },
    {
        name: "StagePass Admin",
        email: "admin@stagepass.dev",
        password: "Admin123!",
        role: "ADMIN"
    }
];

const buildSeedEvents = () => [
    // Concerts (6 upcoming)
    {
        eventCode: "CON-ARR-VDR",
        name: "AR Rahman Wonderment Tour Live",
        venue: "Navlakhi Ground, Vadodara",
        category: "concert",
        dateTime: daysFromNow(7, 19, 30),
        ticketPrice: 799,
        seatsAvailable: 120
    },
    {
        eventCode: "CON-ARIJIT-AMD",
        name: "Arijit Singh Symphony Night",
        venue: "Narendra Modi Stadium, Ahmedabad",
        category: "concert",
        dateTime: daysFromNow(14, 19, 0),
        ticketPrice: 1499,
        seatsAvailable: 250
    },
    {
        eventCode: "CON-INDIE-MUM",
        name: "Indie Acoustic Sunset Sessions",
        venue: "Jio World Garden, Mumbai",
        category: "concert",
        dateTime: daysFromNow(21, 18, 0),
        ticketPrice: 499,
        seatsAvailable: 45
    },
    {
        eventCode: "CON-RDB-VDR",
        name: "Ultimate Hits of RD Burman Live",
        venue: "Sir Sayajirao Nagar Gruh, Vadodara",
        category: "concert",
        dateTime: daysFromNow(10, 20, 0),
        ticketPrice: 599,
        seatsAvailable: 4
    },
    {
        eventCode: "CON-SUFI-DEL",
        name: "Sufi Fusion Under The Stars",
        venue: "JLN Stadium, Delhi-NCR",
        category: "concert",
        dateTime: daysFromNow(30, 19, 30),
        ticketPrice: 1999,
        seatsAvailable: 0
    },
    {
        eventCode: "CON-FREE-BLR",
        name: "Community Indie Jam Open Mic",
        venue: "Cubbon Bandstand, Bengaluru",
        category: "concert",
        dateTime: daysFromNow(5, 17, 30),
        ticketPrice: 0,
        seatsAvailable: 80
    },

    // Conferences (6 upcoming)
    {
        eventCode: "CONF-TECH-VDR",
        name: "Gujarat FullStack & AI Summit 2027",
        venue: "Maharaja Sayajirao Convention Centre, Vadodara",
        category: "conference",
        dateTime: daysFromNow(18, 9, 30),
        ticketPrice: 999,
        seatsAvailable: 180
    },
    {
        eventCode: "CONF-DEV-BLR",
        name: "Cloud Native & DevOps India",
        venue: "KTPO Convention Centre, Bengaluru",
        category: "conference",
        dateTime: daysFromNow(45, 9, 0),
        ticketPrice: 2499,
        seatsAvailable: 300
    },
    {
        eventCode: "CONF-FIN-MUM",
        name: "FinTech Product Builders Forum",
        venue: "Jio World Convention Centre, Mumbai",
        category: "conference",
        dateTime: daysFromNow(60, 10, 0),
        ticketPrice: 3499,
        seatsAvailable: 90
    },
    {
        eventCode: "CONF-UX-PUN",
        name: "Design Systems & UX Craft Con",
        venue: "JW Marriott SB Road, Pune",
        category: "conference",
        dateTime: daysFromNow(25, 10, 0),
        ticketPrice: 1299,
        seatsAvailable: 75
    },
    {
        eventCode: "CONF-OPEN-HYD",
        name: "Open Source Builders Meetup",
        venue: "T-Hub Phase 2, Hyderabad",
        category: "conference",
        dateTime: daysFromNow(12, 11, 0),
        ticketPrice: 0,
        seatsAvailable: 150
    },
    {
        eventCode: "CONF-DATA-AMD",
        name: "Data Engineering & Lakehouse Day",
        venue: "Science City Auditorium, Ahmedabad",
        category: "conference",
        dateTime: daysFromNow(28, 9, 30),
        ticketPrice: 799,
        seatsAvailable: 3
    },

    // Sports (6 upcoming)
    {
        eventCode: "SPT-CRIC-AMD",
        name: "Gujarat Titans vs Mumbai T20 Clash",
        venue: "Narendra Modi Stadium, Ahmedabad",
        category: "sports",
        dateTime: daysFromNow(16, 19, 30),
        ticketPrice: 1499,
        seatsAvailable: 500
    },
    {
        eventCode: "SPT-MAR-VDR",
        name: "Vadodara Heritage Night Half Marathon",
        venue: "Akota Stadium, Vadodara",
        category: "sports",
        dateTime: daysFromNow(22, 6, 0),
        ticketPrice: 399,
        seatsAvailable: 350
    },
    {
        eventCode: "SPT-ISL-MUM",
        name: "Indian Super League Derby Night",
        venue: "Mumbai Football Arena, Mumbai",
        category: "sports",
        dateTime: daysFromNow(19, 19, 30),
        ticketPrice: 699,
        seatsAvailable: 140
    },
    {
        eventCode: "SPT-BAD-HYD",
        name: "All India Open Badminton Finals",
        venue: "Gachibowli Indoor Stadium, Hyderabad",
        category: "sports",
        dateTime: daysFromNow(35, 16, 0),
        ticketPrice: 899,
        seatsAvailable: 60
    },
    {
        eventCode: "SPT-PKL-PUN",
        name: "Pro Kabaddi League Triple Header",
        venue: "Balewadi Sports Complex, Pune",
        category: "sports",
        dateTime: daysFromNow(9, 20, 0),
        ticketPrice: 499,
        seatsAvailable: 5
    },
    {
        eventCode: "SPT-CHESS-CHN",
        name: "Grandmaster Rapid Chess Invitational",
        venue: "Nehru Indoor Stadium, Chennai",
        category: "sports",
        dateTime: daysFromNow(40, 14, 0),
        ticketPrice: 299,
        seatsAvailable: 0
    },

    // Theatre (6 upcoming)
    {
        eventCode: "THT-MUGH-MUM",
        name: "Mughal-e-Azam: The Grand Musical",
        venue: "NCPA Jamshed Bhabha Theatre, Mumbai",
        category: "theatre",
        dateTime: daysFromNow(20, 19, 0),
        ticketPrice: 2999,
        seatsAvailable: 85
    },
    {
        eventCode: "THT-COM-VDR",
        name: "Gujarati Comedy Play: Chaal Jeevi Laiye",
        venue: "Pandit Deendayal Auditorium, Vadodara",
        category: "theatre",
        dateTime: daysFromNow(8, 20, 30),
        ticketPrice: 399,
        seatsAvailable: 110
    },
    {
        eventCode: "THT-HAM-BLR",
        name: "Hamlet: Contemporary Stage Adaptation",
        venue: "Ranga Shankara, Bengaluru",
        category: "theatre",
        dateTime: daysFromNow(27, 19, 30),
        ticketPrice: 599,
        seatsAvailable: 40
    },
    {
        eventCode: "THT-FOLK-JAI",
        name: "Rajasthani Folk & Puppetry Gala",
        venue: "Jawahar Kala Kendra, Jaipur",
        category: "theatre",
        dateTime: daysFromNow(32, 18, 30),
        ticketPrice: 299,
        seatsAvailable: 95
    },
    {
        eventCode: "THT-IMPR-DEL",
        name: "Late Night Improv & Standup Play",
        venue: "Kamani Auditorium, Delhi-NCR",
        category: "theatre",
        dateTime: daysFromNow(11, 21, 0),
        ticketPrice: 499,
        seatsAvailable: 2
    },
    {
        eventCode: "THT-DRAM-AMD",
        name: "Classic Drama Festival Opening Night",
        venue: "Tagore Memorial Hall, Ahmedabad",
        category: "theatre",
        dateTime: daysFromNow(50, 19, 0),
        ticketPrice: 699,
        seatsAvailable: 70
    },

    // Past events (2 archived to verify upcoming-only filtering)
    {
        eventCode: "PAST-CON-VDR",
        name: "Retro 90s Bollywood Nostalgia Night",
        venue: "Sir Sayajirao Nagar Gruh, Vadodara",
        category: "concert",
        dateTime: daysFromNow(-10, 19, 30),
        ticketPrice: 899,
        seatsAvailable: 25
    },
    {
        eventCode: "PAST-CONF-BLR",
        name: "JavaScript Architecture Symposium",
        venue: "Nimhans Convention Centre, Bengaluru",
        category: "conference",
        dateTime: daysFromNow(-20, 10, 0),
        ticketPrice: 1199,
        seatsAvailable: 30
    }
];

const upsertUsers = async () => {
    const seeded = {};

    for (const userInput of SEED_USERS) {
        const email = userInput.email.toLowerCase();
        let user = await User.findOne({ email });

        if (!user) {
            const hashedPassword = await bcrypt.hash(userInput.password, 12);
            user = await User.create({
                name: userInput.name,
                email,
                password: hashedPassword,
                role: userInput.role
            });
        }

        seeded[email] = user;
    }

    return seeded;
};

const CATEGORY_DETAIL_DEFAULTS = {
    concert: {
        duration: "3 Hours",
        language: "Hindi, English",
        ageLimit: "5yrs +",
        highlights: [
            "Live acoustic & orchestral stage production",
            "Multiple curated seating and standing zones",
            "Instant digital pass entry at venue gates"
        ]
    },
    conference: {
        duration: "6 Hours",
        language: "English",
        ageLimit: "16yrs +",
        highlights: [
            "Keynote sessions with industry practitioners",
            "Hands-on technical tracks and Q&A panels",
            "Networking lounge & digital attendance pass"
        ]
    },
    sports: {
        duration: "4 Hours",
        language: "English, Hindi",
        ageLimit: "All Ages",
        highlights: [
            "Live stadium & arena viewing blocks",
            "Dedicated fan entry lanes and concessions",
            "Official event timing & digital ticket pass"
        ]
    },
    theatre: {
        duration: "2 Hours 15 Mins",
        language: "Hindi, Gujarati, English",
        ageLimit: "12yrs +",
        highlights: [
            "Full-stage theatrical lighting and sound design",
            "Reserved auditorium seating experience",
            "15-minute intermission included"
        ]
    }
};

const formatSeedShowDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const buildBookingConfigForEvent = (event) => {
    const baseDate = new Date(event.dateTime);
    const day1 = formatSeedShowDate(baseDate);
    const day2 = formatSeedShowDate(new Date(baseDate.getTime() + DAY_MS));

    const isSeated = event.category === "theatre";
    const totalSeats = Number(event.seatsAvailable || 0);
    const basePrice = Number(event.ticketPrice || 0);

    const shows = isSeated
        ? [
              { showDate: day1, showTimes: ["04:30 PM", "07:30 PM"] },
              { showDate: day2, showTimes: ["06:00 PM"] }
          ]
        : [
              { showDate: day1, showTimes: ["07:00 PM"] },
              { showDate: day2, showTimes: ["05:00 PM", "08:00 PM"] }
          ];

    if (basePrice === 0) {
        return {
            bookingType: isSeated ? "seated" : "general",
            maxTicketsPerBooking: 10,
            shows,
            ticketCategories: [
                {
                    name: "community-pass",
                    label: "Community Entry Pass",
                    price: 0,
                    seatsAvailable: totalSeats,
                    description: "Complimentary general access pass"
                }
            ],
            ...(isSeated
                ? { seatLayout: { rows: ["A", "B", "C", "D"], seatsPerRow: 8 } }
                : {})
        };
    }

    const tier1Seats = Math.ceil(totalSeats * 0.5);
    const tier2Seats = Math.ceil(totalSeats * 0.3);
    const tier3Seats = Math.max(0, totalSeats - tier1Seats - tier2Seats);

    const ticketCategories = isSeated
        ? [
              {
                  name: "balcony",
                  label: "Balcony Tier",
                  price: basePrice,
                  seatsAvailable: tier1Seats,
                  description: "Elevated auditorium view"
              },
              {
                  name: "dress-circle",
                  label: "Dress Circle",
                  price: Math.round(basePrice * 1.5),
                  seatsAvailable: tier2Seats,
                  description: "Center auditorium cushioned seating"
              },
              {
                  name: "orchestra-vip",
                  label: "Orchestra Front",
                  price: Math.round(basePrice * 2.2),
                  seatsAvailable: tier3Seats,
                  description: "Closest front-row stage view"
              }
          ]
        : [
              {
                  name: "student-entry",
                  label: "Student / Early Entry",
                  price: basePrice,
                  seatsAvailable: tier1Seats,
                  description: "Standard event pass"
              },
              {
                  name: "silver",
                  label: "Silver Zone",
                  price: Math.round(basePrice * 1.6),
                  seatsAvailable: tier2Seats,
                  description: "Dedicated mid-arena viewing section"
              },
              {
                  name: "vip",
                  label: "VIP Lounge Pass",
                  price: Math.round(basePrice * 2.5),
                  seatsAvailable: tier3Seats,
                  description: "Priority entry lane & front viewing zone"
              }
          ];

    return {
        bookingType: isSeated ? "seated" : "general",
        maxTicketsPerBooking: 10,
        shows,
        ticketCategories,
        ...(isSeated
            ? { seatLayout: { rows: ["A", "B", "C", "D"], seatsPerRow: 8 } }
            : {})
    };
};

const resolveEventMedia = (event) => {
    const title = (event?.name || "").toLowerCase();
    const category = event?.category;

    if (category === "concert") {
        const asset = /acoustic|sufi|indie|jam|unplugged/i.test(title)
            ? "/assets/events/concert-acoustic.jpg"
            : "/assets/events/concert-live.jpg";
        return { posterUrl: asset, bannerUrl: asset };
    }

    if (category === "conference") {
        const asset = /design|ux|craft|fintech|product/i.test(title)
            ? "/assets/events/conference-design.jpg"
            : "/assets/events/conference-tech.jpg";
        return { posterUrl: asset, bannerUrl: asset };
    }

    if (category === "sports") {
        const asset = /marathon|run|chess/i.test(title)
            ? "/assets/events/sports-marathon.jpg"
            : "/assets/events/sports-stadium.jpg";
        return { posterUrl: asset, bannerUrl: asset };
    }

    if (category === "theatre") {
        const asset = /comedy|improv|standup/i.test(title)
            ? "/assets/events/comedy-standup.jpg"
            : "/assets/events/theatre-stage.jpg";
        return { posterUrl: asset, bannerUrl: asset };
    }

    return {
        posterUrl: "/assets/events/concert-live.jpg",
        bannerUrl: "/assets/events/concert-live.jpg"
    };
};

const enrichEvent = (event) => {
    const defaults = CATEGORY_DETAIL_DEFAULTS[event.category] || {};
    const bookingConfig = buildBookingConfigForEvent(event);
    const media = resolveEventMedia(event);
    return {
        ...defaults,
        ...bookingConfig,
        ...media,
        address: event.venue,
        description: `${event.name} at ${event.venue}. Experience a curated live ${event.category} showcase with real-time seat availability, instant pass confirmation, and hassle-free gate entry.`,
        ...event
    };
};

const upsertEvents = async (shouldReset) => {
    const eventsInput = buildSeedEvents().map(enrichEvent);
    const seededEvents = {};

    for (const item of eventsInput) {
        if (shouldReset) {
            const updated = await Event.findOneAndUpdate(
                { eventCode: item.eventCode },
                { $set: item },
                { upsert: true, returnDocument: "after", runValidators: true }
            );
            seededEvents[item.eventCode] = updated;
        } else {
            const {
                description,
                highlights,
                duration,
                language,
                ageLimit,
                address,
                bookingType,
                maxTicketsPerBooking,
                shows,
                ticketCategories,
                seatLayout,
                posterUrl,
                bannerUrl,
                ...core
            } = item;
            const updated = await Event.findOneAndUpdate(
                { eventCode: item.eventCode },
                {
                    $setOnInsert: core,
                    $set: {
                        description,
                        highlights,
                        duration,
                        language,
                        ageLimit,
                        address,
                        bookingType,
                        maxTicketsPerBooking,
                        shows,
                        ticketCategories,
                        posterUrl,
                        bannerUrl,
                        ...(seatLayout ? { seatLayout } : {})
                    }
                },
                { upsert: true, returnDocument: "after", runValidators: true }
            );
            seededEvents[item.eventCode] = updated;
        }
    }

    return seededEvents;
};

const seedSampleBookings = async (demoUser, eventsMap, shouldReset) => {
    if (!demoUser) {
        return 0;
    }

    if (shouldReset) {
        await Booking.deleteMany({ user: demoUser._id });
    }

    const existingCount = await Booking.countDocuments({ user: demoUser._id });
    if (existingCount > 0) {
        return 0;
    }

    const rahmanEvent = eventsMap["CON-ARR-VDR"];
    const marathonEvent = eventsMap["SPT-MAR-VDR"];
    const playEvent = eventsMap["THT-COM-VDR"];

    const bookingsToCreate = [
        {
            user: demoUser._id,
            event: rahmanEvent._id,
            tickets: 2,
            totalPrice: rahmanEvent.ticketPrice * 2,
            bookedAt: new Date(Date.now() - 2 * DAY_MS),
            status: "confirmed"
        },
        {
            user: demoUser._id,
            event: marathonEvent._id,
            tickets: 1,
            totalPrice: marathonEvent.ticketPrice,
            bookedAt: new Date(Date.now() - 1 * DAY_MS),
            status: "confirmed"
        },
        {
            user: demoUser._id,
            event: playEvent._id,
            tickets: 2,
            totalPrice: playEvent.ticketPrice * 2,
            bookedAt: new Date(Date.now() - 3 * DAY_MS),
            cancelledAt: new Date(Date.now() - 2 * DAY_MS),
            status: "cancelled"
        }
    ];

    await Booking.insertMany(bookingsToCreate);
    return bookingsToCreate.length;
};

const runSeed = async () => {
    const shouldReset = process.argv.includes("--reset");

    try {
        await connectDB();

        const usersMap = await upsertUsers();
        const eventsMap = await upsertEvents(shouldReset);
        const bookingsCreated = await seedSampleBookings(
            usersMap["demo.user@stagepass.dev"],
            eventsMap,
            shouldReset
        );

        const totalUpcoming = await Event.countDocuments({
            dateTime: { $gt: new Date() }
        });

        console.log("Seed completed successfully:");
        console.log(`- Users ensured: ${Object.keys(usersMap).length}`);
        console.log(`- Events ensured: ${Object.keys(eventsMap).length} (${totalUpcoming} total upcoming in DB)`);
        console.log(`- Sample bookings created for demo user: ${bookingsCreated}`);
    } finally {
        await mongoose.disconnect();
    }
};

runSeed().catch((error) => {
    console.error("Seed failed:", error.message);
    process.exit(1);
});
