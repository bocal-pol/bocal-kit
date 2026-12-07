namespace Shop.Domain;

using Shop.Infrastructure;

/// <summary>Order uses Repository: Domain -> Infrastructure (layer violation).</summary>
public partial class Order
{
    private readonly OrderRepository _repo;
    public string Note = "Shop.Api.OrdersController"; // string must not create an edge
}
