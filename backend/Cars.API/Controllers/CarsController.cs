using Cars.Application.Cars;
using Cars.Application.Cars.DTOs;
using Cars.Domain;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cars.API.Controllers;

[Authorize]
public class CarsController : BaseApiController
{
    private const long MaxPhotoSize = 5_000_000;

    private static readonly string[] AllowedExtensions =
    [
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
    ];

    private readonly ISender _sender;
    private readonly IWebHostEnvironment _environment;

    public CarsController(ISender sender, IWebHostEnvironment environment)
    {
        _sender = sender;
        _environment = environment;
    }

    private string UploadDirectory =>
        Path.Combine(
            _environment.WebRootPath
                ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"),
            "uploads",
            "cars");

    [HttpGet]
    public async Task<ActionResult<List<CarDto>>> GetCars()
    {
        return await _sender.Send(new GetCarsList.Query());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CarDto>> GetCar(Guid id)
    {
        var car = await _sender.Send(new Details.Query { Id = id });

        if (car is null)
        {
            return NotFound();
        }

        return car;
    }

    [HttpPost]
    public async Task<ActionResult<CarDto>> CreateCar(Car car)
    {
        var result = await _sender.Send(new Create.Command { Car = car });

        return CreatedAtAction(
            nameof(GetCar),
            new { id = result.Id },
            result);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateCar(Guid id, Car car)
    {
        var result = await _sender.Send(new Edit.Command
        {
            Id = id,
            Car = car
        });

        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }

    [Authorize]
    [HttpPut("{id:guid}/features")]
    public async Task<IActionResult> UpdateFeatures(Guid id, UpdateCarFeaturesDto dto)
    {
        var result = await _sender.Send(
            new UpdateCarFeatures.Command
            {
                CarId = id,
                FeatureIds = dto.FeatureIds,
            });

        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteCar(Guid id)
    {
        // Rekordy CarPhotos usuwa baza (kaskadowo), ale pliki na dysku
        // trzeba usunąć samodzielnie – dlatego najpierw pobieramy zdjęcia auta.
        var car = await _sender.Send(new Details.Query { Id = id });

        var result = await _sender.Send(new Delete.Command { Id = id });

        if (!result)
        {
            return NotFound();
        }

        foreach (var photo in car?.Photos ?? [])
        {
            DeletePhotoFile(Path.GetFileName(new Uri(photo.Url).AbsolutePath));
        }

        return NoContent();
    }

    [Authorize]
    [HttpPost("{id:guid}/photos")]
    [RequestSizeLimit(MaxPhotoSize + 100_000)]
    public async Task<ActionResult<CarPhotoDto>>
        UploadPhoto(Guid id, IFormFile file, CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest("Nie przesłano pliku.");
        }

        if (file.Length > MaxPhotoSize)
        {
            return BadRequest("Plik jest za duży. Maksymalny rozmiar to 5 MB.");
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

        if (!AllowedExtensions.Contains(extension)
            || !file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest("Dozwolone są tylko pliki JPG, JPEG, PNG i WebP.");
        }

        // Nazwa pliku od użytkownika nie trafia na dysk – generujemy własną.
        var fileName = $"{Guid.NewGuid()}{extension}";

        Directory.CreateDirectory(UploadDirectory);

        var filePath = Path.Combine(UploadDirectory, fileName);

        await using (var stream = System.IO.File.Create(filePath))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var url = $"{Request.Scheme}://{Request.Host}/uploads/cars/{fileName}";

        var result = await _sender.Send(new AddCarPhoto.Command
            {
                CarId = id,
                FileName = fileName,
                Url = url,
            },
            cancellationToken);

        if (result is null)
        {
            System.IO.File.Delete(filePath);

            return NotFound();
        }

        return CreatedAtAction(nameof(GetCar), new { id }, result);
    }

    // Zmiana zdjęcia głównego niczego nie usuwa, więc wystarczy
    // zalogowany użytkownik – tak jak przy uploadzie.
    [Authorize]
    [HttpPut("{id:guid}/photos/{photoId:guid}/main")]
    public async Task<IActionResult> SetMainPhoto(Guid id, Guid photoId, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(
            new SetMainCarPhoto.Command
            {
                CarId = id,
                PhotoId = photoId,
            },
            cancellationToken);

        if (!result)
        {
            return NotFound();
        }

        return NoContent();
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:guid}/photos/{photoId:guid}")]
    public async Task<IActionResult> DeletePhoto(Guid id, Guid photoId, CancellationToken cancellationToken)
    {
        var fileName = await _sender.Send(
                new DeleteCarPhoto.Command
                {
                    CarId = id,
                    PhotoId = photoId,
                },
                cancellationToken);

        if (fileName is null)
        {
            return NotFound();
        }

        DeletePhotoFile(fileName);

        return NoContent();
    }

    private void DeletePhotoFile(string fileName)
    {
        // GetFileName odcina ewentualne katalogi, więc usuwamy
        // tylko pliki z katalogu uploads/cars.
        var filePath = Path.Combine(UploadDirectory, Path.GetFileName(fileName));

        if (System.IO.File.Exists(filePath))
        {
            System.IO.File.Delete(filePath);
        }
    }
}
