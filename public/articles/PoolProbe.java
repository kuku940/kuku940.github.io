import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.*;

public class PoolProbe {
    public static void main(String[] args) throws InterruptedException {
        probe(4);
        probe(8);
    }

    private static void probe(int capacity) throws InterruptedException {
        var pool = new ThreadPoolExecutor(2, 4, 30, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(capacity), new ThreadPoolExecutor.AbortPolicy());
        var started = ConcurrentHashMap.<Integer>newKeySet();
        var rejected = new TreeSet<Integer>();
        var ready = new CountDownLatch(capacity == 4 ? 4 : 2);
        var queuedPair = new CountDownLatch(2);
        var release = new CountDownLatch(1);
        try {
            for (int i = 1; i <= 10; i++) {
                int id = i;
                try {
                    pool.execute(() -> {
                        started.add(id);
                        ready.countDown();
                        if (id == 3 || id == 4) queuedPair.countDown();
                        try {
                            release.await();
                        } catch (InterruptedException e) {
                            Thread.currentThread().interrupt();
                        }
                    });
                } catch (RejectedExecutionException e) {
                    rejected.add(id);
                }
            }
            if (!ready.await(5, TimeUnit.SECONDS)) throw new AssertionError("start timeout");
            if (capacity == 4) {
                verify(pool, started, rejected, Set.of(1, 2, 7, 8), 4, Set.of(9, 10));
                // All workers and queue slots are occupied until release.
                pool.setRejectedExecutionHandler(new ThreadPoolExecutor.DiscardPolicy());
                var future = pool.submit(() -> 11);
                try {
                    future.get(100, TimeUnit.MILLISECONDS);
                    throw new AssertionError("discarded task ran");
                } catch (TimeoutException expected) {
                    System.out.println("discarded future done=" + future.isDone());
                } catch (ExecutionException e) {
                    throw new AssertionError(e);
                } finally {
                    future.cancel(false);
                }
            } else {
                verify(pool, started, rejected, Set.of(1, 2), 8, Set.of());
                pool.setMaximumPoolSize(8);
                verify(pool, started, rejected, Set.of(1, 2), 8, Set.of());
                pool.setCorePoolSize(4);
                if (!queuedPair.await(5, TimeUnit.SECONDS)) throw new AssertionError("resize timeout");
                verify(pool, started, rejected, Set.of(1, 2, 3, 4), 6, Set.of());
            }
        } finally {
            release.countDown();
            pool.shutdown();
            if (!pool.awaitTermination(5, TimeUnit.SECONDS)) pool.shutdownNow();
        }
    }
    private static void verify(ThreadPoolExecutor pool, Set<Integer> started, Set<Integer> rejected,
                               Set<Integer> expected, int waiting, Set<Integer> refused) {
        int queued = pool.getQueue().size();
        System.out.printf("core=%d max=%d started=%s queued=%d rejected=%s%n",
                pool.getCorePoolSize(), pool.getMaximumPoolSize(), new TreeSet<>(started), queued, rejected);
        if (!started.equals(expected) || queued != waiting || !rejected.equals(refused))
            throw new AssertionError("unexpected admission");
    }
}
