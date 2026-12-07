namespace Shop.Api;

using Repo = Shop.Infrastructure.OrderRepository;

public sealed record OrdersController(Repo Repository)
{
    public Shop.Domain.Order Get() => Repository.Find(1);
}
