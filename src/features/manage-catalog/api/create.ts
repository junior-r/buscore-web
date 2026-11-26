import { useMutation, useQueryClient } from '@tanstack/react-query';
import { categoryKeys, type Category, type Topic } from '@/entities/category';
import { api, toApiError } from '@/shared/api';

/** `key` = Idempotency-Key for this submission (one per open dialog, so a retry never duplicates). */
export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, parentId, key }: { name: string; parentId: string | null; key: string }): Promise<Category> => {
      const { data, error, response } = await api.POST('/api/v1/categories', {
        body: { name, parentId },
        headers: { 'Idempotency-Key': key },
      });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.tree() }),
  });
}

export function useCreateTopic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, categoryId, key }: { name: string; categoryId: string; key: string }): Promise<Topic> => {
      const { data, error, response } = await api.POST('/api/v1/categories/{id}/topics', {
        params: { path: { id: categoryId } },
        body: { name },
        headers: { 'Idempotency-Key': key },
      });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    onSuccess: (topic) => queryClient.invalidateQueries({ queryKey: categoryKeys.topics(topic.categoryId) }),
  });
}
