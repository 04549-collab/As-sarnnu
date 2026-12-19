"""Custom pagination for the Arsenic Monitor API."""

from rest_framework.pagination import PageNumberPagination


class StandardResultsSetPagination(PageNumberPagination):
    """PageNumberPagination with a configurable page size.

    Supports ``?page_size=`` and the alias ``?limit=`` so clients can request
    larger result sets (up to ``max_page_size``).
    """

    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 1000

    def get_page_size(self, request):
        # Accept ``limit`` as a friendly alias for ``page_size``
        if self.page_size_query_param:
            if request.query_params.get(self.page_size_query_param) is None:
                limit = request.query_params.get('limit')
                if limit is not None:
                    try:
                        return min(int(limit), self.max_page_size)
                    except (TypeError, ValueError):
                        pass
        return super().get_page_size(request)
