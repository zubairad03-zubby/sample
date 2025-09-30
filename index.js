import express from 'express';
import { MongoClient, ObjectId, ReturnDocument } from 'mongodb';
import cors from 'cors'

const server = express()
const port = 3000
server.get(('/'), (req, res) => {
    res.send("server running")
})

server.get(('/user'), (req, res) => {
    res.send("user route")
})

server.listen(port, () => {
    console.log(`server is running on http://localhost:${port}`);
})

const uri = "mongodb+srv://zubairad03_db_user:zubairad03@cluster0.u6zn4n0.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
const dbName = 'moviesDB';
let db;

//connect to MongoDB
async function connectToMongoDB() {
    const client = new MongoClient(uri);
    try {
        await client.connect();
        db = client.db(dbName);
        console.log("Connected to MongoDB");
    } catch (error) {
        console.error("Error connecting to MongoDB:", error);
        process.exit(1); // Exit the process with an error code
    }

}

connectToMongoDB();

//Middleware setup

server.use(express.json());
server.use(cors({
    origin: 'http:localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedheaders: ['Content-Type', 'Authorization']
}));

server.use((req, res, next) => {
    req.db = db;
    req.db.ObjectId = ObjectId;
    next();
})
server.post('/movies/bulk', async (req, res) => {
    try {
        const movies = req.body.movies;
        const result = await req.db.collection('movies').insertMany(movies);
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

server.get('/movies', async (req, res) => {
    try {
        const movie = await req.db.collection('movies').find().limit(20).toArray();
        if (movie) {
            res.json(movie);
        }
        else {
            res.status(404).json({ message: 'No movies found' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

server.patch('/movies/:id', async (req, res) => {
    try {
        const movieId = req.params.id;
        const updates = req.body;
        const updatedMovie = await req.db.collection('movies').findOneAndUpdate(
            { _id: new req.db.ObjectId(movieId) },
            { $set: updates },
            { returnDocument: 'after' }
        );
        if (updatedMovie) {
            res.json(updatedMovie);

        }
        else {
            res.status(404).json({ message: 'Movie not found' });
        }
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

server.delete('/movies/:id', async (req, res) => {
    try {
        const movieId = req.params.id;
        const deletedMovie = await req.db.collection('movies').deleteOne(
            { _id: new req.db.ObjectId(movieId) },
        );
        if (deletedMovie) {
            res.json(deletedMovie);

        }
        else {
            res.status(404).json({ message: 'cant delete this' });
        }
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

server.get('/movies/count', async (req, res) => {
    try {
        const count = await req.db.collection('movies').countDocuments();
        return res.status(200).json({ count });
    } catch (error) {
        return res.status(500).json({ error: error.message })
    }
})


//Aggregation
server.get('/movies/aggregation', async (req, res) => {
    try {
        const aggregation = await req.db.collection('movies').aggregate([
            { $match: { genres: { $in: ["Action", "Crime"] } } },
            { $group: { _id: '$genres', avgRating: { $avg: '$rating' } } },
            { $sort: { avgRating: -1 } },
            { $limit: 5 }
        ]).toArray();
        res.json(aggregation);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Bulk-Write

server.post('/movies/operations', async (req, res) => {
    try {
        const Operations = req.body.Operations;
        const result = await req.db.collection("movies").bulkWrite(Operations);
        return res.status(200).json(result);
    } catch (error) {
        console.log(error);  
        return res.status(500).json({ error: error.message });

    }
}) 
