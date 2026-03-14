import { GetUsersData } from '../dto/get-users.data';
import { GetUsersDto } from '../dto/get-users.dto';

describe('GetUsersData', () => {
  describe('fromRequest()', () => {
    it('should apply defaults when optional fields are omitted', () => {
      const dto: GetUsersDto = {};
      const data = GetUsersData.fromRequest(dto);

      expect(data.page).toBe(1);
      expect(data.perPage).toBe(15);
      expect(data.sortBy).toBe('created_at');
      expect(data.sortOrder).toBe('DESC');
      expect(data.search).toBeUndefined();
    });

    it('should map explicitly provided values', () => {
      const dto: GetUsersDto = {
        search: 'alice',
        page: 3,
        perPage: 10,
        sortBy: 'name',
        sortOrder: 'ASC',
      };

      const data = GetUsersData.fromRequest(dto);

      expect(data.search).toBe('alice');
      expect(data.page).toBe(3);
      expect(data.perPage).toBe(10);
      expect(data.sortBy).toBe('name');
      expect(data.sortOrder).toBe('ASC');
    });
  });

  describe('offset getter', () => {
    it('should calculate offset as (page - 1) * perPage', () => {
      const data = new GetUsersData(undefined, 1, 15, 'created_at', 'DESC');
      expect(data.offset).toBe(0);

      const data2 = new GetUsersData(undefined, 3, 10, 'name', 'ASC');
      expect(data2.offset).toBe(20);
    });
  });
});
