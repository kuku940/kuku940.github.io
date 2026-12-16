import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.*;

public class PoolProbe {
    public static void main(String[] args) throws InterruptedException {
        var pool = new ThreadPoolExecutor(2, 4, 30, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(4), new ThreadPoolExecutor.AbortPolicy());
        var started = ConcurrentHashMap.<Integer>newKeySet();
        var rejected = new TreeSet<Integer>();
        var ready = new CountDownLatch(4);
        var release = new CountDownLatch(1);
        try {
            for (int i = 1; i <= 10; i++) {
                int id = i;
                try {
                    pool.execute(() -> {
                        started.add(id);
                        ready.countDown();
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
            int queued = pool.getQueue().size();
            System.out.printf("started=%s queued=%d rejected=%s%n", new TreeSet<>(started), queued, rejected);
            if (!started.equals(Set.of(1,2,7,8)) || queued != 4 || !rejected.equals(Set.of(9,10)))
                throw new AssertionError("unexpected admission");
        } finally {
            release.countDown();
            pool.shutdown();
            if (!pool.awaitTermination(5, TimeUnit.SECONDS)) pool.shutdownNow();
        }
    }
}
