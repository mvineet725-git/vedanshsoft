using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;

namespace VedanshSoftware.Api.Common;

/// <summary>Answers 409 when a record was changed by someone else after it was opened.</summary>
public class ConcurrencyConflictFilter : IExceptionFilter
{
    public void OnException(ExceptionContext context)
    {
        if (context.Exception is DbUpdateConcurrencyException)
        {
            context.Result = new ConflictObjectResult(new
            {
                message = "This inquiry was changed by someone else. Reload the page and try again."
            });
            context.ExceptionHandled = true;
        }
    }
}
