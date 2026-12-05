SELECT setval(
    pg_get_serial_sequence('public.categories', 'id'),
    (SELECT max(id) FROM public.categories),
    true
);

SELECT setval(
    pg_get_serial_sequence('public.tasks', 'id'),
    (SELECT max(id) FROM public.tasks),
    true
);