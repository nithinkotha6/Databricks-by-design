import java.io.IOException;
import org.apache.hadoop.fs.FileStatus;
import org.apache.hadoop.fs.LocalFileSystem;
import org.apache.hadoop.fs.Path;
import org.apache.hadoop.fs.RawLocalFileSystem;
import org.apache.hadoop.fs.permission.FsPermission;

/**
 * Windows only. Hadoop's local file system runs winutils.exe for every permission lookup and chmod, which makes each
 * streaming micro-batch (dozens of file operations) take many seconds. This variant reports fixed permissions and
 * ignores chmod; reads, writes, renames and listings are the stock implementation, so what lands on disk is unchanged.
 * Compiled and registered (fs.file.impl) by make_streams.py.
 */
public class FastLocalFileSystem extends LocalFileSystem {
  private static final FsPermission PERMISSION = new FsPermission((short) 0644);

  public FastLocalFileSystem() {
    super(new FastRawLocalFileSystem());
  }

  static class FastRawLocalFileSystem extends RawLocalFileSystem {
    private static FileStatus plain(FileStatus s) {
      return new FileStatus(s.getLen(), s.isDirectory(), 1, s.getBlockSize(), s.getModificationTime(), s.getAccessTime(),
          PERMISSION, "spark", "spark", s.getPath());
    }

    @Override
    public FileStatus getFileStatus(Path f) throws IOException {
      return plain(super.getFileStatus(f));
    }

    @Override
    public FileStatus getFileLinkStatus(Path f) throws IOException {
      return plain(super.getFileLinkStatus(f));
    }

    @Override
    public FileStatus[] listStatus(Path f) throws IOException {
      FileStatus[] all = super.listStatus(f);
      FileStatus[] out = new FileStatus[all.length];
      for (int i = 0; i < all.length; i++) {
        out[i] = plain(all[i]);
      }
      return out;
    }

    @Override
    public void setPermission(Path p, FsPermission permission) {}

    @Override
    public void setOwner(Path p, String username, String groupname) {}
  }
}
