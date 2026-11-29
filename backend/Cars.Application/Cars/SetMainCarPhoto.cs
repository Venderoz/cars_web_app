using Cars.Infrastructure;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Cars.Application.Cars;

public class SetMainCarPhoto
{
    public class Command : IRequest<bool>
    {
        public Guid CarId { get; set; }

        public Guid PhotoId { get; set; }
    }

    public class Handler : IRequestHandler<Command, bool>
    {
        private readonly DataContext _context;

        public Handler(DataContext context)
        {
            _context = context;
        }

        public async Task<bool> Handle(Command request, CancellationToken cancellationToken)
        {
            var photos = await _context.CarPhotos
                .Where(p => p.CarId == request.CarId)
                .ToListAsync(cancellationToken);

            // Zdjęcie musi należeć do wskazanego samochodu.
            if (!photos.Any(p => p.Id == request.PhotoId))
            {
                return false;
            }

            // Samochód ma dokładnie jedno zdjęcie główne.
            foreach (var photo in photos)
            {
                photo.IsMain = photo.Id == request.PhotoId;
            }

            await _context.SaveChangesAsync(cancellationToken);

            return true;
        }
    }
}
