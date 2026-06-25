import express from 'express';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();

const PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');

app.get('/', async (req, res) => {
    try {
        const search = (req.query.search || '').toLowerCase();
        const sort = req.query.sort || 'newest';
        const page = Number(req.query.page) || 1;
        const limit = 10;
        const skip = (page - 1) * limit;

        const where = search
            ? {
                title: {
                    contains: search,
                },
            }
            : {};

        const orderBy =
            sort === 'oldest'
                ? { createdAt: 'asc' }
                : { createdAt: 'desc' };

        const total = await prisma.announcement.count({ where });

        const announcements = await prisma.announcement.findMany({
            where,
            orderBy,
            skip,
            take: limit,
        });

        res.render('index', {
            announcements,
            search,
            sort,
            page,
            total,
            pages: Math.ceil(total / limit),
        });
    } catch (err) {
        console.error(err);
        res.status(500).render('500');
    }
});

app.get('/announcements', (req, res) => {
    res.render('new', {
        errors: {},
        values: {}
    });
});

app.post('/announcements', async (req, res) => {
    let { title, description, price, category, contactInfo } = req.body;

    const errors = {};

    if (!title || title.trim().length < 5) {
        errors.title = 'Назва має містити мінімум 5 символів';
    }

    if (!description || description.trim().length < 10) {
        errors.description = 'Опис має містити мінімум 10 символів';
    }

    if (!price || isNaN(price) || Number(price) <= 0) {
        errors.price = 'Ціна має бути числом більше 0';
    }

    const allowedCategories = ['sale', 'service', 'job', 'other'];
    if (!allowedCategories.includes(category)) {
        errors.category = 'Категорія некоректна';
    }

    if (!contactInfo || contactInfo.trim().length < 5) {
        errors.contactInfo = 'Контакти мають містити мінімум 5 символів';
    }

    if (Object.keys(errors).length > 0) {
        return res.status(400).render('new', {
            errors,
            values: { title, description, price, category, contactInfo }
        });
    }

    try {
        await prisma.announcement.create({
            data: {
                title: title.toLowerCase(),
                description,
                price: Number(price),
                category,
                contactInfo
            },
        });

        res.redirect('/');
    } catch (err) {
        console.error(err);
        res.status(500).render('500');
    }
});

app.get('/announcements/:id', async (req, res) => {
    try {
        const announcement = await prisma.announcement.findUnique({
            where: { id: Number(req.params.id) },
        });

        if (!announcement) return res.status(404).render('404');

        res.render('announcement', { announcement });
    } catch (err) {
        console.error(err);
        res.status(500).render('500');
    }
});

app.delete('/announcements/:id', async (req, res) => {
    try {
        await prisma.announcement.delete({
            where: { id: Number(req.params.id) },
        });

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false });
    }
});

app.listen(PORT, () =>
    console.log(`Server running on http://localhost:${PORT}`)
);
